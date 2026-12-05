import type { NextConfig } from "next";
import { execSync } from "node:child_process";
import pkg from "./package.json";
import { ALIAS_REDIRECTS } from "./src/lib/routes";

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
  // Baseline security headers. A strict script CSP is not set because the AdSense script and the
  // scripts it loads come from many Google hosts; see docs/SECURITY_REVIEW.md.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), serial=(), hid=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/compress", destination: "/compress-image", permanent: false },
      { source: "/resize", destination: "/resize-image", permanent: false },
      { source: "/workspace", destination: "/convert", permanent: false },
      // JPEG and JPG, TIF and TIFF, and other names for the same task: one canonical page each (308).
      ...ALIAS_REDIRECTS.map((r) => ({ ...r, permanent: true })),
    ];
  },
};

export default nextConfig;
