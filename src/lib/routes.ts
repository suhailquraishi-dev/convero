/**
 * Every top-level page served by app/[slug]: working tools, presets and format hubs.
 * One list for routing, the sitemap and alias redirects. Relative imports only (next.config.ts loads it).
 */
import { aliasRedirects } from "./aliases";
import { HUBS, PRESETS } from "./landing";
import { AVAILABLE_TOOLS } from "./registry";

export const SLUG_PAGES = [...AVAILABLE_TOOLS.map((t) => t.slug), ...PRESETS.map((p) => p.slug), ...HUBS.map((h) => h.slug)];

export const ALIAS_REDIRECTS = aliasRedirects(SLUG_PAGES);
