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

/** Optional address for privacy, security and legal enquiries; falls back to the contact email. */
export const PRIVACY_EMAIL = process.env.NEXT_PUBLIC_PRIVACY_EMAIL?.trim() || CONTACT_EMAIL;

/**
 * Where "Request a tool" goes: the contact email when set (private), otherwise the public issue
 * tracker. Never carries files or file names; the visitor writes the request themselves.
 */
export function toolRequestHref(query?: string) {
  const subject = "Tool request";
  const body = query ? `I was looking for: ${query.slice(0, 80)}\n\n` : "";
  if (CONTACT_EMAIL) return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  // The tracker is public, so the search text is not copied into it.
  return `${REPO_URL}/issues/new?title=${encodeURIComponent(`${subject}: `)}`;
}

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

/**
 * The site-wide share image (src/app/opengraph-image.png). Pages that set their own openGraph
 * object replace the inherited one, so they must list this image again.
 */
export const OG_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "Convero: file conversion that runs in your browser" };
