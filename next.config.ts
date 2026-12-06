import type { NextConfig } from "next";
import { execSync } from "node:child_process";
import pkg from "./package.json";
import { ALIAS_REDIRECTS } from "./src/lib/routes";
import { APP_ORIGIN, SITE_ORIGIN } from "./src/lib/embed";

/**
 * Build identifier: release version plus short commit, e.g. "0.2.0+7b3511c". Vercel provides the
 * commit at build time; locally it comes from git. Nothing secret is exposed.
 */
function shortCommit() {
  const fromVercel = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  if (fromVercel) return fromVercel;
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}
const COMMIT = shortCommit();

const isDev = process.env.NODE_ENV === "development";
const SITE_HOST = SITE_ORIGIN ? new URL(SITE_ORIGIN).hostname : "";
/** The converter's own host, when it has one (production). See src/lib/embed.ts. */
const APP_HOST = APP_ORIGIN && new URL(APP_ORIGIN).hostname !== SITE_HOST ? new URL(APP_ORIGIN).hostname : "";

const BASELINE = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), serial=(), hid=()" },
];

/**
 * Site pages carry ads and measurement, which load from many Google hosts, so their policy limits
 * framing, plugins, base URLs and form targets but not script hosts. See SECURITY_REVIEW.md.
 */
const SITE_CSP = [
  "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
  // Only on an https site. On a local http build Safari would also upgrade the http converter
  // frame (Chrome exempts loopback addresses), and it would never load.
  ...(SITE_ORIGIN?.startsWith("https:") ? ["upgrade-insecure-requests"] : []),
].join("; ");

/**
 * The converter (/embed) handles files, so it may load and contact its own origin only: no
 * third-party script, image, font or connection, and no form or base-URL tricks. Inline scripts
 * are Next.js's own bootstrap; with no other host allowed, nothing injected could send data out.
 * WebAssembly is allowed for the PDF engine. Only the site (and this origin) may frame it.
 */
const EMBED_CSP = [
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

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_RELEASE_VERSION: pkg.version,
    NEXT_PUBLIC_RELEASE_COMMIT: COMMIT,
    NEXT_PUBLIC_RELEASE_ENV: process.env.VERCEL_ENV ?? "local",
    // When this build ran (UTC). Server-only: read by /api/version.
    RELEASE_BUILT_AT: new Date().toISOString(),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path((?!embed(?:/|$)).*)", headers: [...BASELINE, { key: "Content-Security-Policy", value: SITE_CSP }] },
      {
        source: "/embed/:path*",
        headers: [...BASELINE, { key: "Content-Security-Policy", value: EMBED_CSP }, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async redirects() {
    // The converter's host serves the converter only; any other page goes to the site.
    const appHost = APP_HOST ? [{ type: "host" as const, value: APP_HOST }] : [];
    const siteHost = SITE_HOST ? [{ type: "host" as const, value: SITE_HOST }] : [];
    const isolation = APP_HOST
      ? [
          { source: "/", has: appHost, destination: `${SITE_ORIGIN}/`, permanent: false },
          { source: "/:path((?!embed(?:/|$)|_next/)[^.]*)", has: appHost, destination: `${SITE_ORIGIN}/:path`, permanent: false },
          // And the site never serves the converter beside its ads.
          { source: "/embed/:path*", has: siteHost, destination: `${APP_ORIGIN}/embed/:path*`, permanent: false },
        ]
      : [];
    return [
      ...isolation,
      { source: "/compress", destination: "/compress-image", permanent: false },
      { source: "/resize", destination: "/resize-image", permanent: false },
      { source: "/workspace", destination: "/convert", permanent: false },
      // JPEG and JPG, TIF and TIFF, and other names for the same task: one canonical page each (308).
      ...ALIAS_REDIRECTS.map((r) => ({ ...r, permanent: true })),
    ];
  },
};

export default nextConfig;
