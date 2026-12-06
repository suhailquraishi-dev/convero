/**
 * Structured data (JSON-LD) builders. Only properties backed by visible, true facts:
 * no ratings, reviews, download counts, addresses or awards.
 */
import { CONTACT_EMAIL, REPO_URL, SITE_URL } from "./site";

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Convero",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/apple-icon.png`,
    description: "Free file tools that convert, compress and edit images, PDFs, audio, data and archives in the web browser, without uploading files.",
    sameAs: [REPO_URL],
    ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
  };
}

export function websiteLd() {
  return { "@type": "WebSite", "@id": WEBSITE_ID, name: "Convero", url: `${SITE_URL}/`, publisher: { "@id": ORG_ID }, inLanguage: "en" };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })),
  };
}
