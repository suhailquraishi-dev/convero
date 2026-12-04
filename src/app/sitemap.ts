import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/formats";
import { AVAILABLE_TOOLS, toolsForCategory } from "@/lib/registry";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tools", "/convert", "/privacy", "/terms", "/help"];
  // Only categories with at least one working tool are listed, so nothing empty gets indexed.
  const categories = CATEGORIES.filter((c) => toolsForCategory(c.id).some((t) => t.status === "available")).map((c) => `/tools/${c.id}`);
  return [...pages, ...categories, ...AVAILABLE_TOOLS.map((t) => `/${t.slug}`)].map((p) => ({ url: `${base}${p}` }));
}
