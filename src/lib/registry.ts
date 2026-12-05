import { AUDIO_INPUTS, CATEGORIES, Category, FORMATS, IMAGE_INPUTS } from "./formats";

export type SettingValue = string | number | boolean;
export type Settings = Record<string, SettingValue>;

/** Show a field only when another setting has (or doesn't have) a value. Plain data so it can cross to client components. */
export type ShowIf = { key: string; is?: string; not?: string };

/** `advanced` options start collapsed under "More options" unless they differ from the default. */
export type SettingDef = { advanced?: boolean } & (
  | { key: string; label: string; type: "range"; min: number; max: number; step: number; default: number; unit?: string; hint?: string; showIf?: ShowIf }
  | { key: string; label: string; type: "number"; min?: number; max?: number; default: number; unit?: string; hint?: string; optional?: boolean; showIf?: ShowIf }
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[]; default: string; hint?: string; showIf?: ShowIf }
  | { key: string; label: string; type: "toggle"; default: boolean; hint?: string; showIf?: ShowIf }
  | { key: string; label: string; type: "text"; default: string; placeholder?: string; hint?: string; showIf?: ShowIf }
  | { key: string; label: string; type: "color"; default: string; hint?: string; showIf?: ShowIf }
);

const adv = (list: SettingDef[]): SettingDef[] => list.map((d) => ({ ...d, advanced: true }));

export type Engine = "image" | "pdf" | "pdfjs" | "data" | "zip" | "audio" | "none";

export interface Tool {
  slug: string;
  title: string;
  /** Short label used inside the universal converter dropdown. */
  action: string;
  kind: "convert" | "edit";
  category: Category;
  inputs: string[];
  /** Output format id. "same" keeps the input format. */
  output: string;
  /** each: one job per file. combine: all files produce one result. */
  mode: "each" | "combine";
  engine: Engine;
  op: string;
  status: "available" | "soon";
  /** Fixed settings applied by this tool, merged under user settings. */
  preset?: Settings;
  settings: SettingDef[];
  description: string;
  maxSizeMB: number;
  minFiles?: number;
  /** Optional runtime capability check (browser feature detection). */
  requires?: "webp-encode" | "audio-decode" | "pdfjs";
  faq?: { q: string; a: string }[];
  /** Destination converters ("Convert to PNG"): any supported input, one fixed output. Not offered where a specific pair exists. */
  destination?: boolean;
}

/* ------------------------------ settings ------------------------------ */

const quality: SettingDef = { key: "quality", label: "Quality", type: "range", min: 10, max: 100, step: 1, default: 85, unit: "%", hint: "Lower quality gives smaller files." };

const resizeSettings: SettingDef[] = [
  { key: "resize", label: "Resize", type: "select", default: "none", options: [{ value: "none", label: "Keep original size" }, { value: "percent", label: "Scale by percentage" }, { value: "dimensions", label: "Set width and height" }] },
  { key: "percent", label: "Scale", type: "range", min: 5, max: 200, step: 5, default: 50, unit: "%", showIf: { key: "resize", is: "percent" } },
  { key: "width", label: "Width", type: "number", min: 1, max: 16384, default: 1280, unit: "px", optional: true, showIf: { key: "resize", is: "dimensions" } },
  { key: "height", label: "Height", type: "number", min: 1, max: 16384, default: 0, unit: "px", optional: true, hint: "Leave at 0 to follow the aspect ratio.", showIf: { key: "resize", is: "dimensions" } },
  { key: "fit", label: "Fit", type: "select", default: "contain", options: [{ value: "contain", label: "Contain (keep everything)" }, { value: "cover", label: "Cover (crop to fill)" }, { value: "stretch", label: "Stretch" }], showIf: { key: "resize", is: "dimensions" } },
];

const background: SettingDef = { key: "background", label: "Background for transparent areas", type: "color", default: "#ffffff", hint: "JPG has no transparency, so transparent pixels are filled with this colour." };

function imageConvertSettings(target: string): SettingDef[] {
  const list: SettingDef[] = [];
  if (target === "jpg" || target === "webp") list.push(quality);
  if (target === "jpg") list.push(background);
  list.push(...adv(resizeSettings));
  return list;
}

const pageRange = (def = ""): SettingDef => ({ key: "pages", label: "Pages", type: "text", default: def, placeholder: "e.g. 1-3, 5, 8-", hint: "Leave empty for all pages." });

const audioSettings: SettingDef[] = [
  { key: "sampleRate", label: "Sample rate", type: "select", default: "keep", options: [{ value: "keep", label: "Keep original" }, { value: "48000", label: "48 kHz" }, { value: "44100", label: "44.1 kHz" }, { value: "22050", label: "22.05 kHz" }, { value: "16000", label: "16 kHz (voice)" }] },
  { key: "channels", label: "Channels", type: "select", default: "keep", options: [{ value: "keep", label: "Keep original" }, { value: "2", label: "Stereo" }, { value: "1", label: "Mono" }] },
  { key: "start", label: "Start at", type: "number", min: 0, default: 0, unit: "sec" },
  { key: "end", label: "End at", type: "number", min: 0, default: 0, unit: "sec", hint: "0 means the end of the file." },
];

/* ------------------------------- tools -------------------------------- */

const tools: Tool[] = [];

/** Formats that can carry transparency, so the conversion notes stay accurate. */
const ALPHA_INPUTS = new Set(["png", "webp", "gif", "svg", "avif", "ico", "bmp"]);

function pairNote(from: string, to: string) {
  if (to === "jpg") return ALPHA_INPUTS.has(from) ? "JPG has no transparency, so transparent areas are filled with a background colour you choose." : "JPG output is smaller but lossy; set the quality to balance size and detail.";
  if (to === "webp") return from === "jpg" ? "WebP is often smaller than JPG at similar visual quality." : "WebP keeps transparency and is often smaller than PNG or JPG at similar visual quality.";
  if (from === "jpg") return "PNG adds no further loss, but it cannot restore detail that JPG compression already removed, and the file is usually larger.";
  if (from === "svg") return "The vector drawing is turned into pixels at its own size, with transparency kept.";
  return "PNG is lossless, so the pixels are saved without further loss, and transparency is kept.";
}

function imagePair(from: string, to: string, extraInputs: string[] = []) {
  const f = FORMATS[from];
  const t = FORMATS[to];
  tools.push({
    slug: `${from}-to-${to}`,
    title: `${f.label} to ${t.label}`,
    action: t.label,
    kind: "convert",
    category: "image",
    inputs: [from, ...extraInputs],
    output: to,
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    preset: { format: to },
    settings: imageConvertSettings(to),
    description: `Convert ${f.label} images to ${t.label} in your browser. ${pairNote(from, to)}`,
    maxSizeMB: 80,
    requires: to === "webp" ? "webp-encode" : undefined,
  });
}

for (const [from, targets] of Object.entries({
  png: ["jpg", "webp"],
  jpg: ["png", "webp"],
  webp: ["png", "jpg"],
  svg: ["png", "jpg", "webp"],
  gif: ["png", "jpg", "webp"],
  bmp: ["png", "jpg", "webp"],
  avif: ["png", "jpg", "webp"],
  ico: ["png"],
})) {
  for (const to of targets) imagePair(from, to);
}

/* Destination converters: the source is detected per file, the output is fixed. */
for (const to of ["png", "jpg", "webp"]) {
  const t = FORMATS[to];
  tools.push({
    slug: `convert-to-${to}`,
    title: `Convert to ${t.label}`,
    action: t.label,
    kind: "convert",
    category: "image",
    inputs: IMAGE_INPUTS,
    output: to,
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    preset: { format: to },
    settings: imageConvertSettings(to),
    description: `Convert JPG, PNG, WebP, SVG, GIF, BMP, AVIF and ICO images to ${t.label}, several at once and in any mix. ${pairNote("png", to)}`,
    maxSizeMB: 80,
    requires: to === "webp" ? "webp-encode" : undefined,
    destination: true,
  });
}

tools.push(
  {
    slug: "compress-image",
    title: "Compress image",
    action: "Compress",
    kind: "edit",
    category: "image",
    inputs: IMAGE_INPUTS,
    output: "same",
    mode: "each",
    engine: "image",
    op: "compress",
    status: "available",
    settings: [
      { key: "format", label: "Output format", type: "select", default: "auto", options: [{ value: "auto", label: "Automatic (JPG or WebP)" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }, { value: "png", label: "PNG (lossless)" }] },
      { ...quality, default: 75 } as SettingDef,
      { key: "targetKB", label: "Target size", type: "number", min: 0, default: 0, unit: "KB", optional: true, hint: "Optional. Quality is lowered step by step to reach it. We report if it can't be reached." },
      { key: "maxSide", label: "Longest side", type: "number", min: 0, default: 0, unit: "px", optional: true, hint: "Optional. Downscale large images, 0 keeps the size." },
      background,
    ],
    description: "Shrink JPG, PNG and WebP images with a quality slider or a target file size. You see the real before and after size.",
    maxSizeMB: 80,
  },
  {
    slug: "resize-image",
    title: "Resize image",
    action: "Resize",
    kind: "edit",
    category: "image",
    inputs: IMAGE_INPUTS,
    output: "same",
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    preset: { resize: "percent" },
    settings: [
      { key: "format", label: "Output format", type: "select", default: "same", options: [{ value: "same", label: "Same as input" }, { value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }] },
      ...resizeSettings.map((s) => (s.key === "resize" ? { ...s, default: "percent" } as SettingDef : s)),
      quality,
      background,
    ],
    description: "Resize images by percentage or exact pixel dimensions, with contain, cover or stretch fitting.",
    maxSizeMB: 80,
  },
  {
    slug: "crop-image",
    title: "Crop image",
    action: "Crop",
    kind: "edit",
    category: "image",
    inputs: IMAGE_INPUTS,
    output: "same",
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    settings: [
      { key: "crop", label: "Aspect ratio", type: "select", default: "1:1", options: ["1:1", "4:3", "3:2", "16:9", "9:16", "4:5", "21:9"].map((v) => ({ value: v, label: v })) },
      { key: "anchor", label: "Keep", type: "select", default: "center", options: [{ value: "center", label: "Centre" }, { value: "start", label: "Top or left" }, { value: "end", label: "Bottom or right" }, { value: "custom", label: "Custom position" }] },
      { key: "position", label: "Position", type: "range", min: 0, max: 100, step: 1, default: 50, unit: "%", hint: "Or drag the crop area on the preview.", showIf: { key: "anchor", is: "custom" } },
      { key: "format", label: "Output format", type: "select", default: "same", options: [{ value: "same", label: "Same as input" }, { value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }] },
      quality,
    ],
    description: "Crop images to a common aspect ratio such as square, 16:9 or 4:5, keeping the centre or either edge.",
    maxSizeMB: 80,
  },
  {
    slug: "rotate-image",
    title: "Rotate image",
    action: "Rotate",
    kind: "edit",
    category: "image",
    inputs: IMAGE_INPUTS,
    output: "same",
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    preset: { rotate: "90" },
    settings: [
      { key: "rotate", label: "Rotation", type: "select", default: "90", options: [{ value: "90", label: "90° clockwise" }, { value: "180", label: "180°" }, { value: "270", label: "90° counter-clockwise" }] },
      { key: "format", label: "Output format", type: "select", default: "same", options: [{ value: "same", label: "Same as input" }, { value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }] },
      quality,
    ],
    description: "Rotate images by 90, 180 or 270 degrees.",
    maxSizeMB: 80,
  },
  {
    slug: "flip-image",
    title: "Flip image",
    action: "Flip",
    kind: "edit",
    category: "image",
    inputs: IMAGE_INPUTS,
    output: "same",
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    settings: [
      { key: "flip", label: "Direction", type: "select", default: "h", options: [{ value: "h", label: "Horizontal (mirror)" }, { value: "v", label: "Vertical" }, { value: "both", label: "Both" }] },
      { key: "format", label: "Output format", type: "select", default: "same", options: [{ value: "same", label: "Same as input" }, { value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }] },
      quality,
    ],
    description: "Mirror images horizontally, vertically or both.",
    maxSizeMB: 80,
  },
  {
    slug: "remove-image-metadata",
    title: "Remove image metadata",
    action: "Strip metadata",
    kind: "edit",
    category: "image",
    inputs: ["jpg", "png", "webp"],
    output: "same",
    mode: "each",
    engine: "image",
    op: "convert",
    status: "available",
    preset: { format: "same" },
    settings: [{ ...quality, default: 95 } as SettingDef],
    description: "Re-encode JPG, PNG and WebP images from their pixels only, which drops EXIF data such as GPS location and camera details.",
    maxSizeMB: 80,
  },
  { slug: "heic-to-jpg", title: "HEIC to JPG", action: "JPG", kind: "convert", category: "image", inputs: ["heic"], output: "jpg", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Convert iPhone HEIC photos to JPG.", maxSizeMB: 80 },
  { slug: "png-to-avif", title: "Image to AVIF", action: "AVIF", kind: "convert", category: "image", inputs: ["png", "jpg"], output: "avif", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Encode images as AVIF.", maxSizeMB: 80 },
  { slug: "tiff-to-jpg", title: "TIFF to JPG", action: "JPG", kind: "convert", category: "image", inputs: ["tiff"], output: "jpg", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Convert TIFF scans to JPG.", maxSizeMB: 80 },
  { slug: "image-to-svg", title: "Image to SVG", action: "SVG", kind: "convert", category: "image", inputs: ["png", "jpg"], output: "svg", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Trace raster images into vectors.", maxSizeMB: 80 },
);

/* PDF */
tools.push(
  {
    slug: "merge-pdf",
    title: "Merge PDF",
    action: "Merge into one PDF",
    kind: "edit",
    category: "pdf",
    inputs: ["pdf"],
    output: "pdf",
    mode: "combine",
    engine: "pdf",
    op: "merge",
    status: "available",
    minFiles: 2,
    settings: [{ key: "name", label: "File name", type: "text", default: "merged", placeholder: "merged" }],
    description: "Combine several PDFs into one document. Drag rows to set the order.",
    maxSizeMB: 300,
  },
  {
    slug: "split-pdf",
    title: "Split PDF",
    action: "Split",
    kind: "edit",
    category: "pdf",
    inputs: ["pdf"],
    output: "pdf",
    mode: "each",
    engine: "pdf",
    op: "split",
    status: "available",
    settings: [
      { key: "split", label: "Split into", type: "select", default: "pages", options: [{ value: "pages", label: "One file per page" }, { value: "ranges", label: "One file per range" }, { value: "every", label: "Fixed chunks" }] },
      { key: "ranges", label: "Ranges", type: "text", default: "1-2, 3-", placeholder: "e.g. 1-3, 4-6, 7-", showIf: { key: "split", is: "ranges" } },
      { key: "every", label: "Pages per file", type: "number", min: 1, default: 2, showIf: { key: "split", is: "every" } },
    ],
    description: "Split a PDF into single pages, page ranges or fixed-size chunks.",
    maxSizeMB: 300,
  },
  {
    slug: "rotate-pdf",
    title: "Rotate PDF",
    action: "Rotate pages",
    kind: "edit",
    category: "pdf",
    inputs: ["pdf"],
    output: "pdf",
    mode: "each",
    engine: "pdf",
    op: "rotate",
    status: "available",
    settings: [
      { key: "angle", label: "Rotation", type: "select", default: "90", options: [{ value: "90", label: "90° clockwise" }, { value: "180", label: "180°" }, { value: "270", label: "90° counter-clockwise" }] },
      pageRange(),
    ],
    description: "Rotate every page, or only the pages you pick.",
    maxSizeMB: 300,
  },
  {
    slug: "extract-pdf-pages",
    title: "Extract PDF pages",
    action: "Extract pages",
    kind: "edit",
    category: "pdf",
    inputs: ["pdf"],
    output: "pdf",
    mode: "each",
    engine: "pdf",
    op: "extract",
    status: "available",
    settings: [{ ...pageRange("1"), hint: "Pages to keep, in the order you list them." } as SettingDef],
    description: "Pull selected pages out of a PDF into a new file.",
    maxSizeMB: 300,
  },
  {
    slug: "delete-pdf-pages",
    title: "Delete PDF pages",
    action: "Delete pages",
    kind: "edit",
    category: "pdf",
    inputs: ["pdf"],
    output: "pdf",
    mode: "each",
    engine: "pdf",
    op: "delete",
    status: "available",
    settings: [{ ...pageRange("1"), hint: "Pages to remove." } as SettingDef],
    description: "Remove pages you don't need from a PDF.",
    maxSizeMB: 300,
  },
  {
    slug: "images-to-pdf",
    title: "Images to PDF",
    action: "Combine into PDF",
    kind: "convert",
    category: "pdf",
    inputs: IMAGE_INPUTS,
    output: "pdf",
    mode: "combine",
    engine: "pdf",
    op: "images",
    status: "available",
    settings: [
      { key: "pageSize", label: "Page size", type: "select", default: "fit", options: [{ value: "fit", label: "Match each image" }, { value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }] },
      { key: "orientation", label: "Orientation", type: "select", default: "auto", options: [{ value: "auto", label: "Automatic" }, { value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }], showIf: { key: "pageSize", not: "fit" } },
      { key: "margin", label: "Margin", type: "range", min: 0, max: 72, step: 4, default: 0, unit: "pt" },
      { key: "name", label: "File name", type: "text", default: "images", placeholder: "images" },
    ],
    description: "Turn JPG, PNG, WebP and other images into a single PDF, one image per page.",
    maxSizeMB: 80,
  },
  {
    slug: "pdf-to-jpg",
    title: "PDF to JPG",
    action: "JPG pages",
    kind: "convert",
    category: "pdf",
    inputs: ["pdf"],
    output: "jpg",
    mode: "each",
    engine: "pdfjs",
    op: "render",
    status: "available",
    preset: { format: "jpg" },
    settings: [
      { key: "dpi", label: "Resolution", type: "select", default: "150", options: [{ value: "72", label: "72 DPI (screen)" }, { value: "150", label: "150 DPI" }, { value: "300", label: "300 DPI (print)" }] },
      quality,
      pageRange(),
    ],
    description: "Render each PDF page as a JPG image.",
    maxSizeMB: 200,
    requires: "pdfjs",
  },
  {
    slug: "pdf-to-png",
    title: "PDF to PNG",
    action: "PNG pages",
    kind: "convert",
    category: "pdf",
    inputs: ["pdf"],
    output: "png",
    mode: "each",
    engine: "pdfjs",
    op: "render",
    status: "available",
    preset: { format: "png" },
    settings: [
      { key: "dpi", label: "Resolution", type: "select", default: "150", options: [{ value: "72", label: "72 DPI (screen)" }, { value: "150", label: "150 DPI" }, { value: "300", label: "300 DPI (print)" }] },
      pageRange(),
    ],
    description: "Render each PDF page as a PNG image at screen or print resolution. Text in the result is part of the picture.",
    maxSizeMB: 200,
    requires: "pdfjs",
  },
  {
    slug: "pdf-to-text",
    title: "PDF to TXT",
    action: "TXT",
    kind: "convert",
    category: "pdf",
    inputs: ["pdf"],
    output: "txt",
    mode: "each",
    engine: "pdfjs",
    op: "text",
    status: "available",
    settings: [pageRange(), { key: "pageBreaks", label: "Mark page breaks", type: "toggle", default: true }],
    description: "Extract the text layer of a PDF. Scanned pages without a text layer come out empty.",
    maxSizeMB: 200,
    requires: "pdfjs",
  },
  { slug: "compress-pdf", title: "Compress PDF", action: "Compress", kind: "edit", category: "pdf", inputs: ["pdf"], output: "pdf", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Reduce PDF file size.", maxSizeMB: 300 },
  { slug: "pdf-to-word", title: "PDF to Word", action: "DOCX", kind: "convert", category: "pdf", inputs: ["pdf"], output: "docx", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Convert PDF to editable Word.", maxSizeMB: 100 },
  { slug: "protect-pdf", title: "Protect PDF", action: "Protect", kind: "edit", category: "pdf", inputs: ["pdf"], output: "pdf", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Add a password to a PDF.", maxSizeMB: 300 },
);

/* Audio */
const audioLabels: Record<string, string> = { mp3: "MP3", ogg: "OGG", flac: "FLAC", m4a: "M4A", aac: "AAC" };
for (const from of Object.keys(audioLabels)) {
  tools.push({
    slug: `${from}-to-wav`,
    title: `${audioLabels[from]} to WAV`,
    action: "WAV",
    kind: "convert",
    category: "audio",
    inputs: [from],
    output: "wav",
    mode: "each",
    engine: "audio",
    op: "wav",
    status: "available",
    settings: adv(audioSettings),
    description: `Decode ${audioLabels[from]} audio to uncompressed 16-bit WAV, with optional resampling, mono mixdown and trimming.`,
    maxSizeMB: 200,
    requires: "audio-decode",
  });
}
for (const from of ["mp4", "webm", "mov"]) {
  tools.push({
    slug: `${from}-to-wav`,
    title: `${FORMATS[from].label} to WAV`,
    action: "WAV (audio only)",
    kind: "convert",
    category: "audio",
    inputs: [from],
    output: "wav",
    mode: "each",
    engine: "audio",
    op: "wav",
    status: "available",
    settings: adv(audioSettings),
    description: `Extract the soundtrack of a ${FORMATS[from].label} video as a WAV file. Works when your browser can decode the video's audio codec.`,
    maxSizeMB: 300,
    requires: "audio-decode",
  });
}
tools.push({
  slug: "convert-to-wav",
  title: "Convert to WAV",
  action: "WAV",
  kind: "convert",
  category: "audio",
  inputs: [...AUDIO_INPUTS, "mp4", "webm", "mov"],
  output: "wav",
  mode: "each",
  engine: "audio",
  op: "wav",
  status: "available",
  settings: adv(audioSettings),
  description: "Convert MP3, OGG, FLAC, M4A, AAC and WAV audio, or the soundtrack of MP4, WebM and MOV videos, to 16-bit WAV. Works when your browser can decode the codec.",
  maxSizeMB: 300,
  requires: "audio-decode",
  destination: true,
});
tools.push(
  {
    slug: "trim-audio",
    title: "Trim audio",
    action: "Trim",
    kind: "edit",
    category: "audio",
    inputs: AUDIO_INPUTS,
    output: "wav",
    mode: "each",
    engine: "audio",
    op: "wav",
    status: "available",
    settings: [
      { key: "start", label: "Start at", type: "number", min: 0, default: 0, unit: "sec" },
      { key: "end", label: "End at", type: "number", min: 0, default: 30, unit: "sec", hint: "0 means the end of the file." },
      ...adv(audioSettings.slice(0, 2)),
    ],
    description: "Cut a clip out of an audio file by start and end time. Saves as WAV.",
    maxSizeMB: 200,
    requires: "audio-decode",
  },
  { slug: "wav-to-mp3", title: "WAV to MP3", action: "MP3", kind: "convert", category: "audio", inputs: ["wav"], output: "mp3", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Encode audio as MP3.", maxSizeMB: 200 },
  { slug: "flac-to-mp3", title: "FLAC to MP3", action: "MP3", kind: "convert", category: "audio", inputs: ["flac"], output: "mp3", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Encode FLAC as MP3.", maxSizeMB: 200 },
  { slug: "compress-audio", title: "Compress audio", action: "Compress", kind: "edit", category: "audio", inputs: AUDIO_INPUTS, output: "mp3", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: "Lower audio bitrate.", maxSizeMB: 200 },
);

/* Video (P1) */
for (const [slug, title] of [
  ["mov-to-mp4", "MOV to MP4"],
  ["mp4-to-webm", "MP4 to WebM"],
  ["webm-to-mp4", "WebM to MP4"],
  ["video-to-gif", "Video to GIF"],
  ["trim-video", "Trim video"],
  ["compress-video", "Compress video"],
] as const) {
  tools.push({ slug, title, action: title, kind: slug.includes("-to-") ? "convert" : "edit", category: "video", inputs: ["mp4", "mov", "webm"], output: "mp4", mode: "each", engine: "none", op: "", status: "soon", settings: [], description: title, maxSizeMB: 500 });
}

/* Documents (P1) */
for (const [slug, title, input, output] of [
  ["word-to-pdf", "Word to PDF", "docx", "pdf"],
  ["excel-to-pdf", "Excel to PDF", "xlsx", "pdf"],
  ["powerpoint-to-pdf", "PowerPoint to PDF", "pptx", "pdf"],
  ["excel-to-csv", "Excel to CSV", "xlsx", "csv"],
  ["epub-to-pdf", "EPUB to PDF", "epub", "pdf"],
] as const) {
  tools.push({ slug, title, action: FORMATS[output].label, kind: "convert", category: "document", inputs: [input], output, mode: "each", engine: "none", op: "", status: "soon", settings: [], description: title, maxSizeMB: 100 });
}

/* Developer */
tools.push(
  {
    slug: "json-formatter",
    title: "JSON formatter",
    action: "Format JSON",
    kind: "edit",
    category: "developer",
    inputs: ["json"],
    output: "json",
    mode: "each",
    engine: "data",
    op: "json-format",
    status: "available",
    settings: [
      { key: "indent", label: "Indentation", type: "select", default: "2", options: [{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tabs" }, { value: "min", label: "Minify" }] },
      { key: "sortKeys", label: "Sort keys alphabetically", type: "toggle", default: false },
    ],
    description: "Validate, pretty-print or minify JSON. Errors point to the line and column.",
    maxSizeMB: 50,
  },
  {
    slug: "csv-to-json",
    title: "CSV to JSON",
    action: "JSON",
    kind: "convert",
    category: "developer",
    inputs: ["csv"],
    output: "json",
    mode: "each",
    engine: "data",
    op: "csv-json",
    status: "available",
    settings: [
      { key: "delimiter", label: "Delimiter", type: "select", default: "auto", options: [{ value: "auto", label: "Detect automatically" }, { value: ",", label: "Comma" }, { value: ";", label: "Semicolon" }, { value: "tab", label: "Tab" }, { value: "|", label: "Pipe" }] },
      { key: "header", label: "First row is a header", type: "toggle", default: true },
      { key: "numbers", label: "Convert numbers and booleans", type: "toggle", default: true },
    ],
    description: "Turn CSV or TSV rows into a JSON array. Quoted fields and line breaks inside quotes are handled.",
    maxSizeMB: 50,
  },
  {
    slug: "json-to-csv",
    title: "JSON to CSV",
    action: "CSV",
    kind: "convert",
    category: "developer",
    inputs: ["json"],
    output: "csv",
    mode: "each",
    engine: "data",
    op: "json-csv",
    status: "available",
    settings: [{ key: "delimiter", label: "Delimiter", type: "select", default: ",", options: [{ value: ",", label: "Comma" }, { value: ";", label: "Semicolon" }, { value: "tab", label: "Tab" }] }],
    description: "Turn a JSON array of objects into CSV. Columns are the union of all keys; nested values are written as JSON.",
    maxSizeMB: 50,
  },
);

/* Archives */
tools.push(
  {
    slug: "create-zip",
    title: "Create ZIP",
    action: "Bundle into ZIP",
    kind: "convert",
    category: "archive",
    inputs: ["any"],
    output: "zip",
    mode: "combine",
    engine: "zip",
    op: "create",
    status: "available",
    settings: [
      { key: "level", label: "Compression level", type: "range", min: 0, max: 9, step: 1, default: 6, hint: "0 stores files without compression, 9 is smallest and slowest." },
      { key: "name", label: "Archive name", type: "text", default: "archive", placeholder: "archive" },
    ],
    description: "Bundle any files into a single ZIP archive.",
    maxSizeMB: 500,
  },
  {
    slug: "extract-zip",
    title: "Extract ZIP",
    action: "Extract files",
    kind: "convert",
    category: "archive",
    inputs: ["zip"],
    output: "any",
    mode: "each",
    engine: "zip",
    op: "extract",
    status: "available",
    settings: [],
    description: "Open a ZIP archive and download the files inside one by one.",
    maxSizeMB: 500,
  },
  { slug: "create-7z", title: "Create 7Z", action: "7Z", kind: "convert", category: "archive", inputs: ["any"], output: "7z", mode: "combine", engine: "none", op: "", status: "soon", settings: [], description: "Create 7-Zip archives.", maxSizeMB: 500 },
  { slug: "create-tar", title: "Create TAR", action: "TAR", kind: "convert", category: "archive", inputs: ["any"], output: "tar", mode: "combine", engine: "none", op: "", status: "soon", settings: [], description: "Create TAR archives.", maxSizeMB: 500 },
);

/* Fonts */
for (const [slug, title, input, output] of [
  ["ttf-to-woff2", "TTF to WOFF2", "ttf", "woff2"],
  ["otf-to-woff2", "OTF to WOFF2", "otf", "woff2"],
  ["woff2-to-ttf", "WOFF2 to TTF", "woff2", "ttf"],
  ["otf-to-ttf", "OTF to TTF", "otf", "ttf"],
] as const) {
  tools.push({ slug, title, action: FORMATS[output].label, kind: "convert", category: "font", inputs: [input], output, mode: "each", engine: "none", op: "", status: "soon", settings: [], description: title, maxSizeMB: 50 });
}

export const TOOLS = tools;

export function getTool(slug: string) {
  return TOOLS.find((t) => t.slug === slug);
}

export const AVAILABLE_TOOLS = TOOLS.filter((t) => t.status === "available");

export function toolsForCategory(category: Category) {
  return TOOLS.filter((t) => t.category === category);
}

const MB = 1024 * 1024;

/**
 * A plain message if this file is over the tool's limit, otherwise null. The
 * limit is the same `maxSizeMB` the tool page advertises; it is set per engine
 * from what a browser tab handles reliably (audio decodes to many times its size).
 */
export function sizeProblem(tool: Tool | undefined, size: number): string | null {
  if (!tool) return null;
  const limit = tool.maxSizeMB * MB;
  if (size <= limit) return null;
  const mb = (n: number) => (n >= 1024 * MB ? `${(n / 1024 / MB).toFixed(1)} GB` : `${Math.round(n / MB)} MB`);
  return `This file is ${mb(size)}. ${tool.title} works on files up to ${mb(limit)} in a browser tab, so it would likely run out of memory. Try a smaller file.`;
}

/** Categories with at least one working tool. Only these get pages and navigation. */
export const LIVE_CATEGORIES = CATEGORIES.filter((c) => AVAILABLE_TOOLS.some((t) => t.category === c.id));

/** Planned tools, for the roadmap only. Never linked as if they work. */
export const PLANNED_TOOLS = TOOLS.filter((t) => t.status !== "available");

/** Tools that accept a single file of this format, used by the universal converter. */
export function toolsForInput(format: string | null) {
  return AVAILABLE_TOOLS.filter((t) => t.mode === "each" && !t.destination && (format ? t.inputs.includes(format) : false));
}

/** The heading and search title of a tool page: "JPG to PNG Converter", "Compress image". */
export function toolHeading(t: Tool) {
  return t.kind === "convert" && t.slug.includes("-to-") && !t.destination && t.mode === "each" ? `${t.title} Converter` : t.title;
}

/**
 * The label of a tool's run button: what will happen, not a generic "Convert".
 * "Convert to PNG", "Convert 3 files to PNG", "Compress 2 images", "Extract audio to WAV".
 */
export function runLabel(t: Tool, count = 1) {
  const n = count > 1 ? ` ${count} files` : "";
  if (t.kind === "convert" && t.mode === "each" && FORMATS[t.output]) {
    if (t.slug.startsWith("pdf-to-") && t.output !== "txt") return `Convert PDF${n} to ${FORMATS[t.output].label} images`;
    if (["mp4", "webm", "mov"].some((f) => t.inputs[0] === f)) return `Extract audio${count > 1 ? ` from${n}` : ""} to WAV`;
    return `Convert${n} to ${FORMATS[t.output].label}`;
  }
  const verbs: Record<string, string> = {
    "compress-image": "Compress",
    "resize-image": "Resize",
    "crop-image": "Crop",
    "rotate-image": "Rotate",
    "flip-image": "Flip",
    "remove-image-metadata": "Remove metadata from",
    "split-pdf": "Split",
    "rotate-pdf": "Rotate pages in",
    "extract-pdf-pages": "Extract pages from",
    "delete-pdf-pages": "Delete pages from",
    "trim-audio": "Trim",
    "extract-zip": "Extract",
  };
  const verb = verbs[t.slug];
  if (t.slug === "json-formatter") return count > 1 ? `Format${n}` : "Format JSON";
  if (!verb) return t.action;
  const noun = t.category === "image" ? "image" : t.category === "pdf" ? "PDF" : t.category === "audio" ? "audio" : t.slug === "extract-zip" ? "ZIP" : "file";
  if (count > 1) return `${verb} ${count} ${noun === "audio" ? "audio files" : noun === "image" ? "images" : `${noun}s`}`;
  return `${verb} ${noun === "audio" ? "audio" : noun}`;
}

/** For a pair like jpg-to-png, the reverse tool if it exists and works. */
export function reverseTool(t: Tool) {
  const m = t.slug.match(/^([a-z0-9]+)-to-([a-z0-9]+)$/);
  if (!m || t.destination) return undefined;
  const r = getTool(`${m[2]}-to-${m[1]}`);
  return r && r.status === "available" ? r : undefined;
}

/** Single-input to single-output pairs, for the source and destination selectors. */
export function pairTools() {
  return AVAILABLE_TOOLS.filter((t) => /^[a-z0-9]+-to-[a-z0-9]+$/.test(t.slug) && !t.destination && t.inputs.length === 1 && FORMATS[t.output]);
}

export function acceptsFormat(tool: Tool, format: string | null) {
  if (tool.inputs.includes("any")) return true;
  return !!format && tool.inputs.includes(format);
}

export function defaultSettings(tool: Tool): Settings {
  const s: Settings = {};
  for (const def of tool.settings) s[def.key] = def.default;
  return s;
}

export function acceptAttribute(tool: Tool) {
  if (tool.inputs.includes("any")) return undefined;
  return tool.inputs.flatMap((f) => FORMATS[f]?.extensions.map((e) => `.${e}`) ?? []).join(",");
}

export const POPULAR = ["png-to-jpg", "jpg-to-png", "webp-to-png", "compress-image", "merge-pdf", "pdf-to-jpg", "images-to-pdf", "resize-image", "mp3-to-wav", "csv-to-json"];

export function isVisible(def: SettingDef, values: Settings) {
  const c = def.showIf;
  if (!c) return true;
  const v = String(values[c.key] ?? "");
  if (c.is !== undefined) return v === c.is;
  if (c.not !== undefined) return v !== c.not;
  return true;
}

/** Icon format for a tool: the output when it has one, else the first input. */
export function toolIconFormat(t: Tool) {
  return t.output === "same" || t.output === "any" ? (t.inputs[0] === "any" ? "zip" : t.inputs[0]) : t.output;
}

/**
 * Settings from a shared link (?width=1920&height=1080&fit=cover). Every value is checked against
 * the tool's own definitions; unknown keys, out-of-range numbers, unknown options and free text
 * (such as file names) are ignored, so a link can never carry personal data into the page.
 */
export function settingsFromQuery(tool: Tool, query: URLSearchParams): Settings {
  const out: Settings = {};
  for (const def of tool.settings) {
    const raw = query.get(def.key);
    if (raw === null || raw.length > 32) continue;
    if (def.type === "range" || def.type === "number") {
      const n = Number(raw);
      if (!Number.isFinite(n)) continue;
      const min = def.min ?? 0;
      const max = def.max ?? 100000;
      if (n < min || n > max) continue;
      out[def.key] = n;
    } else if (def.type === "select") {
      if (def.options.some((o) => o.value === raw)) out[def.key] = raw;
    } else if (def.type === "toggle") {
      if (raw === "1" || raw === "true") out[def.key] = true;
      else if (raw === "0" || raw === "false") out[def.key] = false;
    } else if (def.type === "color") {
      if (/^#?[0-9a-f]{6}$/i.test(raw)) out[def.key] = raw.startsWith("#") ? raw : `#${raw}`;
    }
  }
  return out;
}
