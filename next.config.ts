import type { NextConfig } from "next";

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
    ];
  },
};

export default nextConfig;
