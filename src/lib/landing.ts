/**
 * Search-intent landing pages that are not tools of their own:
 *  - presets: a real tool opened with settings already filled in ("Compress image to 100 KB");
 *  - format hubs: every working tool for one format ("PNG converter").
 * Only a short, deliberate list is published and indexed. Any other combination of settings is
 * a shareable state of the base tool (query string), canonicalised to the base tool.
 * Relative imports only: next.config.ts loads this through lib/routes.ts.
 */
import { FORMATS } from "./formats";
import { AVAILABLE_TOOLS, getTool, type Settings, type Tool } from "./registry";

export interface Preset {
  slug: string;
  base: string;
  title: string;
  description: string;
  settings: Settings;
  /** One or two plain sentences shown under the workspace. */
  note: string;
}

const kb = (n: number): Preset => {
  const size = n >= 1024 ? `${n / 1024} MB` : `${n} KB`;
  return {
    slug: n >= 1024 ? `compress-image-to-${n / 1024}mb` : `compress-image-to-${n}kb`,
    base: "compress-image",
    title: `Compress image to ${size}`,
    description: `Shrink a JPG, PNG or WebP image to ${size} or less, in your browser. The quality is lowered step by step until the file fits, and you see the real size.`,
    settings: { targetKB: n },
    note: `The target is ${size}${n >= 1024 ? ` (${n} KB)` : ""}. Quality is lowered only as far as needed; if the image still does not fit, Convero tells you the smallest size it reached and you can also set a smaller longest side. Images are never enlarged.`,
  };
};

export const PRESETS: Preset[] = [
  kb(20),
  kb(50),
  kb(100),
  kb(200),
  kb(500),
  kb(1024),
  {
    slug: "resize-image-to-1920x1080",
    base: "resize-image",
    title: "Resize image to 1920 × 1080",
    description: "Resize an image to exactly 1920 × 1080 pixels (Full HD, 16:9) in your browser. Choose whether to crop to fill or fit the whole image.",
    settings: { resize: "dimensions", width: 1920, height: 1080, fit: "cover" },
    note: "Cover fills the whole 1920 × 1080 frame and trims what does not fit; Contain keeps the whole image, so one side may be shorter; Stretch distorts it to fit. Smaller images are enlarged to the size, which can make them soft.",
  },
  {
    slug: "resize-image-to-1080x1080",
    base: "resize-image",
    title: "Resize image to 1080 × 1080",
    description: "Make a square 1080 × 1080 pixel image, the common size for social posts, in your browser. Crop to fill or fit the whole image.",
    settings: { resize: "dimensions", width: 1080, height: 1080, fit: "cover" },
    note: "Cover crops to a square from the centre; Contain fits the whole image inside the square, so one side may be shorter. Smaller images are enlarged to the size, which can make them soft.",
  },
];

export function getPreset(slug: string) {
  return PRESETS.find((p) => p.slug === slug);
}

/** The base tool with the preset's settings as its starting values. */
export function presetTool(p: Preset): Tool {
  const base = getTool(p.base)!;
  return { ...base, preset: { ...(base.preset ?? {}), ...p.settings } };
}

export interface Hub {
  slug: string;
  format: string;
  /** Tools that turn this format into another one. */
  from: Tool[];
  /** Tools that make this format from others. */
  to: Tool[];
  /** Tools that edit, compress or otherwise work on this format. */
  edit: Tool[];
}

const HUB_FORMATS = ["png", "jpg", "webp", "svg", "gif", "pdf", "wav", "mp3", "csv", "json"];

function hubFor(format: string): Hub {
  const conv = (t: Tool) => t.kind === "convert" && t.output !== "same" && t.output !== "any";
  const from = AVAILABLE_TOOLS.filter((t) => conv(t) && t.inputs.includes(format) && t.output !== format && !t.destination);
  const to = AVAILABLE_TOOLS.filter((t) => conv(t) && t.output === format && !t.inputs.every((f) => f === format));
  // Image edits re-encode SVG and GIF as PNG, so they only count as editing for formats they can write.
  const keepsFormat = (t: Tool) => t.engine !== "image" || ["png", "jpg", "webp"].includes(format);
  const edit = AVAILABLE_TOOLS.filter((t) => !from.includes(t) && !to.includes(t) && t.inputs.includes(format) && keepsFormat(t) && (t.kind === "edit" || t.output === format || t.output === "same"));
  return { slug: `${format}-converter`, format, from, to, edit };
}

/** Hubs with at least three working tools; thinner ones would not help anyone. */
export const HUBS: Hub[] = HUB_FORMATS.filter((f) => FORMATS[f]).map(hubFor).filter((h) => h.from.length + h.to.length + h.edit.length >= 3);

export function getHub(slug: string) {
  return HUBS.find((h) => h.slug === slug);
}
