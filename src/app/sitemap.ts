import type { MetadataRoute } from "next";
import { LIVE_CATEGORIES } from "@/lib/registry";
import { GUIDES } from "@/lib/guides";
import { SLUG_PAGES } from "@/lib/routes";
import { LEGAL_PAGES, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tools", "/convert", "/help", ...LEGAL_PAGES.map((p) => p.href)];
  // Only categories with at least one working tool are listed, so nothing empty gets indexed.
  const categories = LIVE_CATEGORIES.map((c) => `/tools/${c.id}`);
  // Guides carry their real "updated" date. Other pages have no lastModified rather than a build date,
  // which would claim every page changed on every deployment.
  const guides = [
    { url: `${SITE_URL}/guides`, lastModified: GUIDES.map((g) => g.updated).sort().at(-1) },
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: g.updated })),
  ];
  return [...[...pages, ...categories, ...SLUG_PAGES.map((s) => `/${s}`)].map((p) => ({ url: `${SITE_URL}${p}` })), ...guides];
}
