import type { MetadataRoute } from "next";
import { AVAILABLE_TOOLS, LIVE_CATEGORIES } from "@/lib/registry";
import { LEGAL_PAGES, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tools", "/convert", "/help", ...LEGAL_PAGES.map((p) => p.href)];
  // Only categories with at least one working tool are listed, so nothing empty gets indexed.
  const categories = LIVE_CATEGORIES.map((c) => `/tools/${c.id}`);
  return [...pages, ...categories, ...AVAILABLE_TOOLS.map((t) => `/${t.slug}`)].map((p) => ({ url: `${SITE_URL}${p}` }));
}
