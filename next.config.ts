import type { NextConfig } from "next";
import { ALIAS_REDIRECTS } from "./src/lib/routes";

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
