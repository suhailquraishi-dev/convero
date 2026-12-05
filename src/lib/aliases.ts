/**
 * Alternative spellings and identical intents that permanently redirect to one canonical page.
 * Each alias points straight at its canonical URL, so there are no redirect chains.
 * Used by next.config.ts (redirects); never listed in the sitemap.
 * Kept free of imports so the Next.js config can load it.
 */
export function aliasRedirects(slugs: string[]): { source: string; destination: string }[] {
  const out = new Map<string, string>();
  const add = (alias: string, canonical: string) => {
    if (alias !== canonical && !slugs.includes(alias) && slugs.includes(canonical)) out.set(`/${alias}`, `/${canonical}`);
  };
  for (const slug of slugs) {
    // JPEG and JPG are the same format: every jpg URL also answers to jpeg.
    if (/(^|-)jpg(-|$)/.test(slug)) add(slug.replace(/(^|-)jpg(?=-|$)/g, "$1jpeg"), slug);
    // TIF and TIFF.
    if (/(^|-)tiff(-|$)/.test(slug)) add(slug.replace(/(^|-)tiff(?=-|$)/g, "$1tif"), slug);
  }
  // The same task under another common name.
  const intents: [string, string][] = [
    ["pdf-to-txt", "pdf-to-text"],
    ["combine-pdf", "merge-pdf"],
    ["join-pdf", "merge-pdf"],
    ["jpg-to-pdf", "images-to-pdf"],
    ["jpeg-to-pdf", "images-to-pdf"],
    ["png-to-pdf", "images-to-pdf"],
    ["image-to-pdf", "images-to-pdf"],
    ["photo-to-pdf", "images-to-pdf"],
    ["image-compressor", "compress-image"],
    ["image-resizer", "resize-image"],
    ["json-beautifier", "json-formatter"],
    ["unzip", "extract-zip"],
    ["cut-audio", "trim-audio"],
    ["remove-exif", "remove-image-metadata"],
  ];
  for (const [alias, canonical] of intents) add(alias, canonical);
  return [...out].map(([source, destination]) => ({ source, destination }));
}
