import type { MetadataRoute } from "next";
import { LIVE_CATEGORIES } from "@/lib/registry";
import { SLUG_PAGES } from "@/lib/routes";
import { LEGAL_PAGES, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tools", "/convert", "/help", ...LEGAL_PAGES.map((p) => p.href)];
  // Only categories with at least one working tool are listed, so nothing empty gets indexed.
  const categories = LIVE_CATEGORIES.map((c) => `/tools/${c.id}`);
  return [...pages, ...categories, ...SLUG_PAGES.map((s) => `/${s}`)].map((p) => ({ url: `${SITE_URL}${p}` }));
}
