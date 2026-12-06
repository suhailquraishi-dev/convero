import type { NextConfig } from "next";
import { execSync } from "node:child_process";
import pkg from "./package.json";
import { mkdirSync, writeFileSync } from "node:fs";
import { APP_ORIGIN, SITE_ORIGIN } from "./src/lib/embed";
import { APP_HOST, EMBED_HEADERS, PAGE_REDIRECTS, SITE_HEADERS, SITE_HOST, VERSION_HEADERS } from "./src/lib/http-rules";

/**
 * Build identifier: release version plus short commit, e.g. "0.2.0+7b3511c". Vercel and
 * Cloudflare Workers Builds provide the commit at build time; locally it comes from git.
 */
function shortCommit() {
  const fromHost = (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.WORKERS_CI_COMMIT_SHA)?.slice(0, 7);
  if (fromHost) return fromHost;
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}
const COMMIT = shortCommit();

/**
 * "production", "preview" or "" (local). Set CONVERO_ENV explicitly on any host; otherwise Vercel's
 * VERCEL_ENV, or for Cloudflare Workers Builds the branch: main is production, others preview.
 */
function deployEnv() {
  const explicit = process.env.CONVERO_ENV?.trim() || process.env.VERCEL_ENV?.trim();
  if (explicit) return explicit;
  const branch = process.env.WORKERS_CI_BRANCH?.trim();
  if (branch) return branch === "main" ? "production" : "preview";
  return "";
}
const DEPLOY_ENV = deployEnv();

/**
 * STATIC_EXPORT=1 builds plain files into out/ for Cloudflare (docs/launch/CLOUDFLARE_MIGRATION.md).
 * Headers, redirects and the lowercase redirect then come from _headers, _redirects and a small
 * Worker, written by scripts/cloudflare-assets.mjs from the same rules (src/lib/http-rules.ts).
 */
const STATIC_EXPORT = process.env.STATIC_EXPORT === "1";
if (STATIC_EXPORT) {
  mkdirSync(".cloudflare", { recursive: true });
  writeFileSync(
    ".cloudflare/rules.json",
    JSON.stringify({ siteOrigin: SITE_ORIGIN, appOrigin: APP_ORIGIN, siteHost: SITE_HOST, appHost: APP_HOST, siteHeaders: SITE_HEADERS, embedHeaders: EMBED_HEADERS, versionHeaders: VERSION_HEADERS, redirects: PAGE_REDIRECTS }, null, 2),
  );
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(STATIC_EXPORT ? { output: "export" as const } : {}),
  env: {
    NEXT_PUBLIC_RELEASE_VERSION: pkg.version,
    NEXT_PUBLIC_RELEASE_COMMIT: COMMIT,
    NEXT_PUBLIC_RELEASE_ENV: DEPLOY_ENV || "local",
    // Read by robots.txt, page metadata and AdSense: previews are never indexed and show no ads.
    DEPLOY_ENV,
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
  ...(STATIC_EXPORT
    ? {}
    : {
        async headers() {
          return [
            { source: "/:path((?!embed(?:/|$)).*)", headers: SITE_HEADERS },
            { source: "/embed/:path*", headers: EMBED_HEADERS },
            { source: "/api/version", headers: VERSION_HEADERS },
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
          return [...isolation, ...PAGE_REDIRECTS];
        },
      }),
};

export default nextConfig;
