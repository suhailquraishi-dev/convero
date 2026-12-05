/**
 * The public origin of the site, used for canonical URLs, the sitemap, robots.txt and Open Graph.
 * Order: NEXT_PUBLIC_SITE_URL (set this once a custom domain is live), then the production
 * domain Vercel provides at build time, then localhost for local development.
 */
function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();

/** Public source repository; its issue tracker is the support channel when no contact email is set. */
export const REPO_URL = "https://github.com/suhailquraishi-dev/convero";
export const ISSUES_URL = `${REPO_URL}/issues`;

/** Optional support email. Never hardcoded: set NEXT_PUBLIC_CONTACT_EMAIL to show one. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

/** Legal and trust pages, shared by the footer and the sitemap. */
export const LEGAL_PAGES = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact and support" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of service" },
  { href: "/cookies", label: "Cookie policy" },
  { href: "/security", label: "File processing and security" },
  { href: "/acceptable-use", label: "Acceptable use" },
] as const;
