export type Category =
  | "image"
  | "pdf"
  | "audio"
  | "video"
  | "document"
  | "developer"
  | "archive"
  | "font";

export interface FormatInfo {
  id: string;
  label: string;
  name: string;
  category: Category;
  extensions: string[];
  mime: string;
}

export const FORMATS: Record<string, FormatInfo> = {
  png: { id: "png", label: "PNG", name: "Portable Network Graphics", category: "image", extensions: ["png"], mime: "image/png" },
  jpg: { id: "jpg", label: "JPG", name: "JPEG image", category: "image", extensions: ["jpg", "jpeg", "jfif"], mime: "image/jpeg" },
  webp: { id: "webp", label: "WebP", name: "WebP image", category: "image", extensions: ["webp"], mime: "image/webp" },
  gif: { id: "gif", label: "GIF", name: "Graphics Interchange Format", category: "image", extensions: ["gif"], mime: "image/gif" },
  bmp: { id: "bmp", label: "BMP", name: "Bitmap image", category: "image", extensions: ["bmp"], mime: "image/bmp" },
  svg: { id: "svg", label: "SVG", name: "Scalable Vector Graphics", category: "image", extensions: ["svg"], mime: "image/svg+xml" },
  avif: { id: "avif", label: "AVIF", name: "AV1 image", category: "image", extensions: ["avif"], mime: "image/avif" },
  ico: { id: "ico", label: "ICO", name: "Windows icon", category: "image", extensions: ["ico"], mime: "image/x-icon" },
  heic: { id: "heic", label: "HEIC", name: "High Efficiency Image", category: "image", extensions: ["heic", "heif"], mime: "image/heic" },
  tiff: { id: "tiff", label: "TIFF", name: "Tagged Image File", category: "image", extensions: ["tif", "tiff"], mime: "image/tiff" },

  pdf: { id: "pdf", label: "PDF", name: "Portable Document Format", category: "pdf", extensions: ["pdf"], mime: "application/pdf" },

  mp3: { id: "mp3", label: "MP3", name: "MPEG audio", category: "audio", extensions: ["mp3"], mime: "audio/mpeg" },
  wav: { id: "wav", label: "WAV", name: "Waveform audio", category: "audio", extensions: ["wav"], mime: "audio/wav" },
  ogg: { id: "ogg", label: "OGG", name: "Ogg Vorbis audio", category: "audio", extensions: ["ogg", "oga", "opus"], mime: "audio/ogg" },
  flac: { id: "flac", label: "FLAC", name: "Free Lossless Audio Codec", category: "audio", extensions: ["flac"], mime: "audio/flac" },
  m4a: { id: "m4a", label: "M4A", name: "MPEG-4 audio", category: "audio", extensions: ["m4a"], mime: "audio/mp4" },
  aac: { id: "aac", label: "AAC", name: "Advanced Audio Coding", category: "audio", extensions: ["aac"], mime: "audio/aac" },

  mp4: { id: "mp4", label: "MP4", name: "MPEG-4 video", category: "video", extensions: ["mp4", "m4v"], mime: "video/mp4" },
  webm: { id: "webm", label: "WebM", name: "WebM video", category: "video", extensions: ["webm"], mime: "video/webm" },
  mov: { id: "mov", label: "MOV", name: "QuickTime video", category: "video", extensions: ["mov", "qt"], mime: "video/quicktime" },
  gifv: { id: "gifv", label: "GIF", name: "Animated GIF", category: "video", extensions: [], mime: "image/gif" },

  docx: { id: "docx", label: "DOCX", name: "Word document", category: "document", extensions: ["docx"], mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  xlsx: { id: "xlsx", label: "XLSX", name: "Excel workbook", category: "document", extensions: ["xlsx"], mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  pptx: { id: "pptx", label: "PPTX", name: "PowerPoint deck", category: "document", extensions: ["pptx"], mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
  txt: { id: "txt", label: "TXT", name: "Plain text", category: "document", extensions: ["txt", "text", "md", "log"], mime: "text/plain" },
  epub: { id: "epub", label: "EPUB", name: "E-book", category: "document", extensions: ["epub"], mime: "application/epub+zip" },

  json: { id: "json", label: "JSON", name: "JavaScript Object Notation", category: "developer", extensions: ["json"], mime: "application/json" },
  csv: { id: "csv", label: "CSV", name: "Comma-separated values", category: "developer", extensions: ["csv", "tsv"], mime: "text/csv" },

  zip: { id: "zip", label: "ZIP", name: "ZIP archive", category: "archive", extensions: ["zip"], mime: "application/zip" },
  "7z": { id: "7z", label: "7Z", name: "7-Zip archive", category: "archive", extensions: ["7z"], mime: "application/x-7z-compressed" },
  tar: { id: "tar", label: "TAR", name: "Tape archive", category: "archive", extensions: ["tar"], mime: "application/x-tar" },

  ttf: { id: "ttf", label: "TTF", name: "TrueType font", category: "font", extensions: ["ttf"], mime: "font/ttf" },
  otf: { id: "otf", label: "OTF", name: "OpenType font", category: "font", extensions: ["otf"], mime: "font/otf" },
  woff: { id: "woff", label: "WOFF", name: "Web Open Font", category: "font", extensions: ["woff"], mime: "font/woff" },
  woff2: { id: "woff2", label: "WOFF2", name: "Web Open Font 2", category: "font", extensions: ["woff2"], mime: "font/woff2" },

  any: { id: "any", label: "Any file", name: "Any file", category: "archive", extensions: [], mime: "application/octet-stream" },
};

export const IMAGE_INPUTS = ["png", "jpg", "webp", "gif", "bmp", "svg", "avif", "ico"];
export const LOSSY_IMAGE = ["jpg", "webp"];
export const AUDIO_INPUTS = ["mp3", "wav", "ogg", "flac", "m4a", "aac"];

export const CATEGORIES: { id: Category; label: string; blurb: string }[] = [
  { id: "image", label: "Image", blurb: "Convert, compress, resize, crop and rotate images." },
  { id: "pdf", label: "PDF", blurb: "Merge, split, rotate and turn pages into images or text." },
  { id: "audio", label: "Audio", blurb: "Decode audio to WAV, trim clips and extract soundtracks." },
  { id: "video", label: "Video", blurb: "Convert, trim and compress video." },
  { id: "document", label: "Documents", blurb: "Office exports and text extraction." },
  { id: "developer", label: "Developer", blurb: "Format JSON and move data between CSV and JSON." },
  { id: "archive", label: "Archives", blurb: "Bundle files into archives." },
  { id: "font", label: "Fonts", blurb: "Convert between desktop and web font formats." },
];

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i + 1).toLowerCase();
}

export function formatFromExtension(ext: string): string | null {
  for (const f of Object.values(FORMATS)) {
    if (f.extensions.includes(ext)) return f.id;
  }
  return null;
}
