/**
 * Response headers and redirects, defined once and used by both hosts:
 * - next.config.ts turns them into Next.js headers() and redirects() (Vercel, next start);
 * - the static build for Cloudflare writes them to _headers and _redirects files
 *   (scripts/cloudflare-assets.mjs), which Cloudflare applies without running any code.
 */
import { APP_ORIGIN, SITE_ORIGIN } from "./embed";
import { ALIAS_REDIRECTS } from "./routes";

const isDev = process.env.NODE_ENV === "development";

export const SITE_HOST = SITE_ORIGIN ? new URL(SITE_ORIGIN).hostname : "";
/** The converter's own host, when it has one (production). See src/lib/embed.ts. */
export const APP_HOST = APP_ORIGIN && new URL(APP_ORIGIN).hostname !== SITE_HOST ? new URL(APP_ORIGIN).hostname : "";

export type Header = { key: string; value: string };

export const BASELINE: Header[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), serial=(), hid=()" },
];

/**
 * Site pages carry ads and measurement, which load from many Google hosts, so their policy limits
 * framing, plugins, base URLs and form targets but not script hosts. See SECURITY_REVIEW.md.
 */
export const SITE_CSP = [
  "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
  // Only on an https site. On a local http build Safari would also upgrade the http converter
  // frame (Chrome exempts loopback addresses), and it would never load.
  ...(SITE_ORIGIN?.startsWith("https:") ? ["upgrade-insecure-requests"] : []),
].join("; ");

/**
 * The converter (/embed) handles files, so it may load and contact its own origin only: no
 * third-party script, image, font or connection, and no form or base-URL tricks. Inline scripts
 * are Next.js's own bootstrap; with no other host allowed, nothing injected could send data out.
 * WebAssembly is allowed for the PDF and WebP engines. Only the site (and this origin) may frame it.
 */
export const EMBED_CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob: data:",
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  `frame-ancestors 'self'${SITE_ORIGIN ? ` ${SITE_ORIGIN}` : ""}`,
].join("; ");

export const SITE_HEADERS: Header[] = [...BASELINE, { key: "Content-Security-Policy", value: SITE_CSP }];
export const EMBED_HEADERS: Header[] = [...BASELINE, { key: "Content-Security-Policy", value: EMBED_CSP }, { key: "X-Robots-Tag", value: "noindex, nofollow" }];

const NO_STORE = "no-store, max-age=0";
/** /api/version always shows what is live: never stored by a browser or a CDN. */
export const VERSION_HEADERS: Header[] = [
  { key: "Cache-Control", value: NO_STORE },
  { key: "CDN-Cache-Control", value: NO_STORE },
];

/** Page aliases. permanent: 308; otherwise 307 (Next.js) or 302 (Cloudflare). */
export const PAGE_REDIRECTS: { source: string; destination: string; permanent: boolean }[] = [
  { source: "/compress", destination: "/compress-image", permanent: false },
  { source: "/resize", destination: "/resize-image", permanent: false },
  { source: "/workspace", destination: "/convert", permanent: false },
  // JPEG and JPG, TIF and TIFF, and other names for the same task: one canonical page each (308).
  ...ALIAS_REDIRECTS.map((r) => ({ source: r.source, destination: r.destination, permanent: true })),
];
