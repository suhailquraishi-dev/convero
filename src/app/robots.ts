import type { MetadataRoute } from "next";
import { SEARCH_CRAWLERS, TRAINING_CRAWLERS, trainingPolicy } from "@/lib/crawlers";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** Policy and reasoning: src/lib/crawlers.ts and docs/growth/AI_CRAWLER_POLICY.md. */
export default function robots(): MetadataRoute.Robots {
  // Preview deploys are closed to crawlers; they also send noindex (app/layout.tsx).
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return { rules: [{ userAgent: "*", disallow: "/" }] };
  const training = trainingPolicy();
  return {
    rules: [
      // Named so the policy is explicit; a crawler that matches a named group ignores the "*" group.
      { userAgent: [...SEARCH_CRAWLERS], allow: "/" },
      training === "block" ? { userAgent: [...TRAINING_CRAWLERS], disallow: "/" } : { userAgent: [...TRAINING_CRAWLERS], allow: "/" },
      // Everyone else, including AdSense's Mediapartners-Google.
      { userAgent: "*", allow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
