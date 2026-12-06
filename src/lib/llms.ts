/**
 * Text of /llms.txt: a plain-text summary of Convero for AI tools, following the llmstxt.org proposal.
 * An optional experiment, not a ranking factor: Google states Search does not use it. Generated from
 * the registry and guides, so it never lists a tool that does not work. Public information only.
 */
import { GUIDES } from "@/lib/guides";
import { HUBS, PRESETS } from "@/lib/landing";
import { FORMATS } from "@/lib/formats";
import { AVAILABLE_TOOLS, LIVE_CATEGORIES } from "@/lib/registry";
import { REPO_URL, SITE_URL } from "@/lib/site";

export function llmsText() {
  return [
    "# Convero",
    "",
    `> Free file tools that convert, compress and edit images, PDFs, audio, data and archives in the web browser. Files are processed on the user's device and are not uploaded. No account is needed. ${AVAILABLE_TOOLS.length} tools are available.`,
    "",
    "Key facts:",
    "",
    "- Processing happens in the browser (canvas, Web Audio, pdf-lib, pdf.js, JSZip). Convero has no server that receives files.",
    "- Limits depend on the device: images up to 80 MB, PDFs up to 300 MB, audio up to 200 or 300 MB per file.",
    "- Not available yet: video conversion, office documents (such as PDF to Word), HEIC, AVIF output and PDF compression.",
    "- Free, with no paid plan. Some pages may show clearly labelled ads.",
    "",
    ...LIVE_CATEGORIES.flatMap((c) => [
      `## ${c.label} tools`,
      "",
      ...AVAILABLE_TOOLS.filter((t) => t.category === c.id).map((t) => `- [${t.title}](${SITE_URL}/${t.slug}): ${t.description}`),
      "",
    ]),
    "## Ready-made settings",
    "",
    ...PRESETS.map((p) => `- [${p.title}](${SITE_URL}/${p.slug}): ${p.description}`),
    "",
    "## Format hubs",
    "",
    ...HUBS.map((h) => `- [${FORMATS[h.format]?.label ?? h.format} converter](${SITE_URL}/${h.slug})`),
    "",
    "## Guides and research",
    "",
    ...GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`),
    "",
    "## About",
    "",
    `- [About Convero](${SITE_URL}/about)`,
    `- [File processing and security](${SITE_URL}/security)`,
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Contact](${SITE_URL}/contact)`,
    `- [Source code](${REPO_URL})`,
    "",
  ].join("\n");
}
