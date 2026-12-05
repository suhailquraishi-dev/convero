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
